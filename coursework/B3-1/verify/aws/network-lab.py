#!/usr/bin/env python3
"""Deploy and inspect a disposable network using the official emulator API."""

import base64
from contextlib import ExitStack
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time

ENDPOINT = "https://127.0.0.1:9297"
VPC_CIDR = "10.42.0.0/16"
SUBNET_CIDR = "10.42.1.0/24"
HTTP_CIDR = "0.0.0.0/0"
ADMIN_CIDR = "192.0.2.42/32"
AMI = "ami-00000000000000017"  # Seeded Amazon Linux EBS fixture in the pinned release.
USER_DATA = Path("/opt/b3-user-data.yaml")


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def aws(service, action, *args, expect_error=None):
    result = subprocess.run(
        ["aws", "--endpoint-url", ENDPOINT, "--region", "us-east-1",
         "--output", "json", "--no-cli-pager", "--cli-connect-timeout", "3",
         "--cli-read-timeout", "8", service, action, *args],
        capture_output=True, text=True, timeout=15, check=False,
    )
    if expect_error:
        require(result.returncode and re.search(r"\(" + re.escape(expect_error) + r"\)", result.stderr),
                f"{action}: expected {expect_error}, got status {result.returncode}: {result.stderr.strip()}")
        return None
    require(result.returncode == 0, f"{action}: {result.stderr.strip()}")
    return json.loads(result.stdout) if result.stdout.strip() else None


def ec2(action, *args, **kwargs):
    return aws("ec2", action, *args, **kwargs)


def find(action, collection, field, value):
    return ec2("describe-" + action, "--filters", f"Name={field},Values={value}")[collection]


def instances(instance_id):
    return [i for r in find("instances", "Reservations", "instance-id", instance_id) for i in r["Instances"]]


def wait_for(description, predicate):
    for _ in range(20):
        if predicate():
            return
        time.sleep(0.5)
    raise RuntimeError(f"Timed out waiting for {description}")


def terminate(instance_id):
    ec2("terminate-instances", "--instance-ids", instance_id)
    wait_for("terminated EC2 instance", lambda: all(i["State"]["Name"] == "terminated" for i in instances(instance_id)))


def permission(group_id, port, cidr, **kwargs):
    ec2("authorize-security-group-ingress", "--group-id", group_id, "--protocol", "tcp",
        "--port", str(port), "--cidr", cidr, **kwargs)


def deploy(cleanup, ids):
    vpc = ids["vpc"] = ec2("create-vpc", "--cidr-block", VPC_CIDR)["Vpc"]["VpcId"]
    cleanup.callback(ec2, "delete-vpc", "--vpc-id", vpc)
    subnet = ids["subnet"] = ec2("create-subnet", "--vpc-id", vpc, "--cidr-block", SUBNET_CIDR,
                                 "--availability-zone", "us-east-1a")["Subnet"]["SubnetId"]
    cleanup.callback(ec2, "delete-subnet", "--subnet-id", subnet)
    gateway = ids["gateway"] = ec2("create-internet-gateway")["InternetGateway"]["InternetGatewayId"]
    cleanup.callback(ec2, "delete-internet-gateway", "--internet-gateway-id", gateway)
    attachment = ("--internet-gateway-id", gateway, "--vpc-id", vpc)
    ec2("attach-internet-gateway", *attachment)
    cleanup.callback(ec2, "detach-internet-gateway", *attachment)
    routes = ids["routes"] = ec2("create-route-table", "--vpc-id", vpc)["RouteTable"]["RouteTableId"]
    cleanup.callback(ec2, "delete-route-table", "--route-table-id", routes)
    ec2("create-route", "--route-table-id", routes, "--destination-cidr-block", HTTP_CIDR, "--gateway-id", gateway)
    assoc = ec2("associate-route-table", "--subnet-id", subnet, "--route-table-id", routes)["AssociationId"]
    cleanup.callback(ec2, "disassociate-route-table", "--association-id", assoc)
    group = ids["group"] = ec2("create-security-group", "--vpc-id", vpc, "--group-name", "b3-1-web",
                               "--description", "Synthetic HTTP and admin SSH")["GroupId"]
    cleanup.callback(ec2, "delete-security-group", "--group-id", group)
    permission(group, 80, HTTP_CIDR)
    permission(group, 22, ADMIN_CIDR)
    interface = [{"DeviceIndex": 0, "SubnetId": subnet, "Groups": [group],
                  "AssociatePublicIpAddress": True, "DeleteOnTermination": True}]
    vm = ec2("run-instances", "--image-id", AMI, "--instance-type", "t3.micro", "--count", "1",
             "--network-interfaces", json.dumps(interface), "--user-data", f"file://{USER_DATA}")["Instances"][0]
    ids["instance"] = vm["InstanceId"]
    cleanup.callback(terminate, ids["instance"])
    wait_for("running EC2 instance", lambda: any(i["State"]["Name"] == "running" for i in instances(ids["instance"])))
    vm = instances(ids["instance"])[0]
    ids["interfaces"] = [nic["NetworkInterfaceId"] for nic in vm["NetworkInterfaces"]]
    ids["volumes"] = [disk["Ebs"]["VolumeId"] for disk in vm["BlockDeviceMappings"]]


def verify(ids):
    vpc = find("vpcs", "Vpcs", "vpc-id", ids["vpc"])[0]
    subnet = find("subnets", "Subnets", "subnet-id", ids["subnet"])[0]
    require(vpc["CidrBlock"] == VPC_CIDR and subnet["CidrBlock"] == SUBNET_CIDR
            and subnet["VpcId"] == ids["vpc"], "VPC/subnet placement differs")
    routes = find("route-tables", "RouteTables", "route-table-id", ids["routes"])[0]
    gateway = find("internet-gateways", "InternetGateways", "internet-gateway-id", ids["gateway"])[0]
    require(routes["VpcId"] == ids["vpc"] and any(a.get("SubnetId") == ids["subnet"] for a in routes["Associations"])
            and any(a["VpcId"] == ids["vpc"] for a in gateway["Attachments"])
            and any(r.get("DestinationCidrBlock") == HTTP_CIDR and r.get("GatewayId") == ids["gateway"]
                    and r["State"] == "active" for r in routes["Routes"]), "Default route/attachment differs")
    group = find("security-groups", "SecurityGroups", "group-id", ids["group"])[0]
    rules = set()
    for rule in group["IpPermissions"]:
        require(not any(rule.get(key) for key in ("Ipv6Ranges", "PrefixListIds", "UserIdGroupPairs")),
                "Found unexpected sources in ingress")
        rules.update((rule["IpProtocol"], rule["FromPort"], rule["ToPort"], r["CidrIp"]) for r in rule["IpRanges"])
    require(group["VpcId"] == ids["vpc"] and rules == {("tcp", 80, 80, HTTP_CIDR), ("tcp", 22, 22, ADMIN_CIDR)},
            "Expected only public HTTP and one SSH source")
    permission(ids["group"], 22, ADMIN_CIDR, expect_error="InvalidPermission.Duplicate")
    vm = instances(ids["instance"])[0]
    require(vm["State"]["Name"] == "running" and vm["VpcId"] == ids["vpc"] and vm["SubnetId"] == ids["subnet"]
            and {sg["GroupId"] for sg in vm["SecurityGroups"]} == {ids["group"]}
            and vm.get("PublicIpAddress"), "EC2 placement, public IPv4, or group attachment differs")
    data = ec2("describe-instance-attribute", "--instance-id", ids["instance"], "--attribute", "userData")
    require(base64.b64decode(data["UserData"]["Value"], validate=True) == USER_DATA.read_bytes(), "User-data bytes differ")
    require(ids["interfaces"] and ids["volumes"] and all(d["Ebs"]["DeleteOnTermination"] for d in vm["BlockDeviceMappings"]),
            "Missing disposable network interface or root disk")
    print("PASS: VPC, subnet, gateway route, restricted ingress, duplicate rejection, EC2 and user data", flush=True)


def verify_cleanup(ids):
    for action, collection, field, id_key in (
        ("vpcs", "Vpcs", "vpc-id", "vpc"), ("subnets", "Subnets", "subnet-id", "subnet"),
        ("internet-gateways", "InternetGateways", "internet-gateway-id", "gateway"),
        ("route-tables", "RouteTables", "route-table-id", "routes"),
        ("security-groups", "SecurityGroups", "group-id", "group"),
        ("network-interfaces", "NetworkInterfaces", "network-interface-id", "interfaces"),
        ("volumes", "Volumes", "volume-id", "volumes"),
    ):
        identifiers = ids.get(id_key, ())
        for identifier in ((identifiers,) if isinstance(identifiers, str) else identifiers):
            require(not find(action, collection, field, identifier), f"Cleanup left {identifier}")
    if ids:
        print("PASS: removed lab resources via AWS APIs", flush=True)


def interrupted(signum, _frame):
    # Repeated termination signals must not interrupt the API cleanup already in progress.
    signal.signal(signal.SIGINT, signal.SIG_IGN)
    signal.signal(signal.SIGTERM, signal.SIG_IGN)
    raise SystemExit(128 + signum)


def open_shell(ids):
    env = dict(os.environ, B3_LAB_RESOURCES=json.dumps(ids), PS1="b3-1-emulator> ")
    print("Use `network-lab verify` or `aws ec2 describe-instances`. Exit to destroy the lab.", flush=True)
    command = ["bash", "--noprofile", "--norc"]
    if sys.stdin.isatty():
        command.append("-i")
    shell = subprocess.Popen(command, env=env)
    try:
        status = shell.wait()
        return 128 - status if status < 0 else status
    finally:
        if shell.poll() is None:
            shell.terminate()
            try:
                shell.wait(timeout=2)
            except subprocess.TimeoutExpired:
                shell.kill()
                shell.wait()


def main(mode):
    identity = aws("sts", "get-caller-identity")
    require(identity["Account"] == "000000000000", "Refusing to use a non-emulator account")
    if mode == "verify":
        verify(json.loads(os.environ["B3_LAB_RESOURCES"]))
        return 0
    ids = {}
    with ExitStack() as cleanup:
        # Register first so the audit runs after all deletion callbacks, even on failure.
        cleanup.callback(verify_cleanup, ids)
        deploy(cleanup, ids)
        if mode == "test":
            verify(ids)
            return 0
        return open_shell(ids)


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("test", "shell", "verify"):
        sys.exit("Usage: network-lab test|shell|verify")
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, interrupted)
    try:
        sys.exit(main(sys.argv[1]))
    except (RuntimeError, KeyError, IndexError, ValueError, subprocess.TimeoutExpired) as error:
        sys.exit(f"AWS lab: {error}")

set -eu
case $(uname -m) in
  x86_64) arch=x86_64 machine=pc cpu=max serial=ttyS0 ;;
  aarch64) arch=aarch64 machine=virt cpu=cortex-a72 serial=ttyAMA0 ;;
  *) exit 1 ;;
esac
action=${1:-shell}
boot() {
  "$@" "qemu-system-$arch" -machine "$machine,accel=tcg" -cpu "$cpu" -m 4096 -smp 2 \
    -nodefaults -no-reboot -display none -serial stdio -monitor none -nic none \
    -kernel /vm/kernel -initrd /vm/initrd -append "console=$serial,115200 quiet panic=-1 coursework.$action"
}
case $action in
  shell) boot ;;
  test)
    log=$(mktemp)
    trap 'rm -f "$log"' EXIT
    result=0
    boot timeout 600 >"$log" 2>&1 || result=$?
    cat "$log"
    [ "$result" -eq 0 ] && tr -d '\r' < "$log" | grep -qx COURSEWORK-VM-TEST-PASS
    ;;
  *) exit 2 ;;
esac

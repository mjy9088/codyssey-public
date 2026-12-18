# List repository coursework shortcuts.
default:
    @{{ quote(just_executable()) }} --list

# Prepare a standalone commit, or run B2-2 submission from its project directory.
[positional-arguments]
submit course *args:
    #!/bin/sh
    set -eu
    project={{ quote(justfile_directory() + '/coursework/B2-2') }}
    case {{ quote(invocation_directory()) }} in
      "$project"|"$project"/*)
        exec {{ quote(just_executable()) }} --justfile "$project/workflow.just" --working-directory "$project" submit "$@"
        ;;
    esac
    if [ "$#" -ne 1 ]; then
      printf 'Usage: just submit COURSE\n' >&2
      exit 2
    fi
    exec sh scripts/publish-coursework.sh --prepare "$1"

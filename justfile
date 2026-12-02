# List repository coursework shortcuts.
default:
    @{{ quote(just_executable()) }} --list

# Prepare a standalone submission commit locally; never push.
submit course:
    sh scripts/publish-coursework.sh --prepare {{ quote(course) }}

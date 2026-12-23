#!/bin/sh
# Starts the simulator. The first run also installs its parts into .venv, inside this folder.
set -e
cd "$(dirname "$0")"

new_enough() {
    "$1" -c 'import sys; sys.exit(sys.version_info < (3, 12))' 2>/dev/null
}

if ! new_enough .venv/bin/python || ! cmp -s requirements.txt .venv/installed.txt; then
    python=""
    for name in python3 python3.14 python3.13 python3.12; do
        if new_enough "$name"; then
            python=$name
            break
        fi
    done
    if [ -z "$python" ]; then
        echo "The simulator needs Python 3.12 or newer, and this computer has $(python3 --version 2>/dev/null || echo "no Python 3")."
        echo "Install the latest version from https://www.python.org/downloads/, open a new Terminal window, then run this again."
        exit 1
    fi
    echo "Setting up. This only happens once and may take a few minutes."
    "$python" -m venv --clear .venv
    .venv/bin/python -m pip install --quiet --disable-pip-version-check -r requirements.txt
    cp requirements.txt .venv/installed.txt
fi

exec .venv/bin/python -m pandemic_simulator

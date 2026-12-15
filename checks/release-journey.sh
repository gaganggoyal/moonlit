set -eu
sh checks/local.sh packaged 16-journey 'mode=roof&skip' 100 journey
sh checks/local.sh packaged 16-ash-final 'mode=ash&vent&clean' 100 volcano
sh checks/local.sh packaged 16-friends 'mode=helicopter' 200 friends
sh checks/local.sh release

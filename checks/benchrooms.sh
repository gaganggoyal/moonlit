set -e
sh checks/local.sh packaged 16-leave 'mode=helicopter' 120 friends
sh checks/local.sh series street ash
sh checks/local.sh packaged 16-alpine-Low 'mode=jet&alpine&bench&quality=Low' 100 measure
for preset in High Medium Low; do
 sh checks/local.sh packaged "16-roof-$preset" "skip&bench&quality=$preset" 100 bench
done

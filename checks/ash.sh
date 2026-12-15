set -e
sh checks/local.sh 14-ash 'mode=ash&vent&clean' 100 volcano
sh checks/local.sh 14-lava 'mode=ash&low&clean' 100 low
sh checks/local.sh 14-bomb 'mode=ash&slow&clean&test&noInset' 80 ashclip
sh checks/local.sh 14-clear 'mode=ash&test' 100 ashrescue

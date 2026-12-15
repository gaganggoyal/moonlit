#!/bin/sh
set -eu
sh checks/local.sh plan-wide 'film&mode=roof&clean&quality=High&noInset&sheet' 100 film
sh checks/local.sh plan-tall 'film&mode=roof&clean&quality=High&noInset&sheet&portrait' 100 film
sh checks/local.sh soundmix 'film&mode=roof&clean' 50 ambience
sh checks/export.sh sound
sh checks/local.sh proof 'film&mode=roof&clean&quality=High&noInset&to=2' 50 film

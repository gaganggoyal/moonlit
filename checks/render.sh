#!/bin/sh
set -eu
sh checks/local.sh poster 'film&mode=roof&clean&quality=High&noInset&poster' 40 film
sh checks/local.sh landscape 'film&mode=roof&clean&quality=High&noInset' 40 film
sh checks/export.sh landscape
sh checks/local.sh portrait 'film&mode=roof&clean&quality=High&noInset&portrait' 40 film
sh checks/export.sh portrait

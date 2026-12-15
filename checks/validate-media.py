import glob, json, subprocess, os
checks=[]
for path in sorted(glob.glob('trailer/*.mp4')):
    a=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',path]))
    v=next(s for s in a['streams'] if s['codec_type']=='video')
    audio=next(s for s in a['streams'] if s['codec_type']=='audio')
    size=os.stat(path).st_size
    assert size<512000000 and v['codec_name']=='h264' and audio['codec_name']=='aac'
    dims=(3840,2160) if '4K' in path else (1920,1080)
    if 'Portrait' in path:dims=dims[::-1]
    assert (v['width'],v['height'])==dims
    seconds=15 if 'Teaser' in path else 90
    assert int(v['nb_frames'])==seconds*60 and abs(float(v['duration'])-seconds)<.01
    assert abs(float(audio['duration'])-seconds)<.04
    print(path,dims,v['nb_frames'],v['avg_frame_rate'],v['duration'],audio['duration'],size)
    checks.append(dict(file=os.path.basename(path),bytes=size,dimensions=list(dims),seconds=seconds,frames=int(v['nb_frames']),fps=v['avg_frame_rate'],video='H.264',audio='AAC'))
open('trailer/work/exports.json','w').write(json.dumps(checks,indent=2))

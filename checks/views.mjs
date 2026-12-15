export default async p=>{
 for(let j=0;j<6;j++){
  await p.waitForTimeout(410)
  await p.screenshot({path:'captures/13-'+j+'.png'})
  await p.keyboard.press('c')
 }
}

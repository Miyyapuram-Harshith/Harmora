export const tuning = [40,45,50,55,59,64];
export const strings = ["E","A","D","G","B","e"];
export const names = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
export const pitch = (p:number)=>names[p%12]+(Math.floor(p/12)-1);

export type Frets = (number|null)[] | null;
export type Attack = {start:number; pitches:number[]; frets:Frets};

export function pairs({pitches,frets}:Attack){
  // String order can cross pitch order, and unisons can use two strings.
  const positions=frets?.flatMap((f,i)=>f===null?[]:[
    {midi:tuning[i]+f,tab:strings[i]+"-"+f}
  ]) ?? [];
  return pitches.map(midi=>{
    const index=positions.findIndex(p=>p.midi===midi);
    const tab=index<0?null:positions.splice(index,1)[0].tab;
    return {key:pitch(midi),tab};
  });
}

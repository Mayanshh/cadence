import { CSSProperties, ReactNode } from 'react';
export function Glass({children,className='',style,hue}:{children:ReactNode;className?:string;style?:CSSProperties;hue?:number}){
  return <div className={`glass ${className}`} style={{...(hue!==undefined?{['--h' as string]:hue}:{}),...style}}>{children}</div>;
}

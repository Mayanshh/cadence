import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import { AuthProvider } from '@/store/auth';
import './globals.css';
const f = Bricolage_Grotesque({ subsets:['latin'], variable:'--font' });
export const metadata: Metadata = { title:'Cadence', description:'Discover and listen together' };
export const viewport: Viewport = { width:'device-width', initialScale:1, viewportFit:'cover', themeColor:'#f3f2ee' };
export default function Root({children}:{children:React.ReactNode}){ return <html lang="en"><body className={f.variable}><AuthProvider>{children}</AuthProvider></body></html>; }

import type { Metadata } from 'next';
import './globals.css';
import Nav from './components/Nav';
import PixelSnow from './components/PixelSnow';

export const metadata: Metadata = {
  title: 'Prefect Duty Manager',
  description: 'Manage and view prefect duties efficiently.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Nav />
        {children}
        
        <footer className="app-footer no-print" style={{ position: 'relative', height: '150px', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, zIndex: 0, maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)', WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)' }}>
            <PixelSnow 
              color="#d1d5db"
              flakeSize={0.008}
              minFlakeSize={0.8}
              pixelResolution={250}
              speed={0.8}
              density={0.4}
              direction={270}
              brightness={1.2}
            />
          </div>
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', pointerEvents: 'none' }}>
            <p style={{ margin: 0 }}>Have a great duty!</p>
          </div>
        </footer>

        <div className="print-footer">
          Visit <a href="https://prefectshas.vercel.app/">https://prefectshas.vercel.app/</a> for reference and suggestions of the Prefectorial Council.
        </div>
      </body>
    </html>
  );
}

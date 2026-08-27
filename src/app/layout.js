import { Bodoni_Moda, Jost, Noto_Nastaliq_Urdu, Mea_Culpa} from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';

// Bride & groom name font in the Hero section, loaded from
// public/fonts/Amoresa Regular.otf (was sitting unused before).
const amoresa = localFont({
  src: '../../public/fonts/Amoresa Regular.otf',
  variable: '--font-amoresa',
  display: 'swap',
});

const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-bodoni-moda',
  display: 'swap',
});

const jost = Jost({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-jost',
  display: 'swap',
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-nastaliq',
  display: 'swap',
});

const meaCulpa = Mea_Culpa({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-great-vibes',
  display: 'swap',
});

export const metadata = {
  title: 'Maham & Awais - Wedding Invitation',
  description: 'Join us in celebrating the wedding of Maham Imtiaz and M. Awais Bilal Khan',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${bodoniModa.variable} ${jost.variable} ${meaCulpa.variable} ${notoNastaliq.variable} ${amoresa.variable}`}
    >
      {/* Fixed: removed two classes here, `watercolor-texture` and
          `paper-texture`, that were never actually defined anywhere in the
          CSS - dead classes that did nothing. */}
      <body className="min-h-screen bg-wedding-bg">
        {children}
      </body>
    </html>
  );
}

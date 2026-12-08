import Script from 'next/script';

// GA4 property "Wont Stop Moving" (stream: Website). Set only in apphosting.yaml,
// so local dev and tests send nothing. Enhanced measurement in GA tracks
// client-side route changes, so no per-navigation code is needed here.
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export function GoogleAnalytics() {
  if (!GA_ID || !/^G-[A-Z0-9]+$/.test(GA_ID)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
if(navigator.globalPrivacyControl){window['ga-disable-${GA_ID}']=true;}
gtag('js',new Date());
gtag('config','${GA_ID}',{allow_google_signals:false,allow_ad_personalization_signals:false});`}
      </Script>
    </>
  );
}

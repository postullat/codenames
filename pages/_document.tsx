import { Head, Html, Main, NextScript } from 'next/document';
import { POLYFILLS } from '../lib/polyfills.ts';

export default function Document() {
  return (
    <Html lang="uk">
      <Head>
        <script dangerouslySetInnerHTML={{ __html: POLYFILLS }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

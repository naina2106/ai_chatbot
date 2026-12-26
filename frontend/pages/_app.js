import Head from 'next/head';
import { AuthProvider } from '../utils/authContext';
import '../styles/globals.css';

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Head>
        <title>Nova AI — Real-Time AI Chatbot</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Real-time AI-powered chatbot built with Next.js, Tailwind CSS, Express.js, Socket.io, and MongoDB."
        />
      </Head>
      <Component {...pageProps} />
    </AuthProvider>
  );
}

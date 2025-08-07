import { type AppType } from 'next/app';
import { type Session } from 'next-auth';
import { SessionProvider } from '../providers/SessionProvider';
import { trpc } from '../utils/api';
import '../styles/globals.css';

const MyApp: AppType<{ session: Session | null }> = ({
  Component,
  pageProps: { session, ...pageProps },
}) => {
  return (
    <SessionProvider>
      <Component {...pageProps} />
    </SessionProvider>
  );
};

export default trpc.withTRPC(MyApp);
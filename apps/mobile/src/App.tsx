import { useBootSplashDismiss } from '@sistem/shared';
import { AppRouter } from './app/router/AppRouter';

function App() {
  // React has drawn: the inline splash from index.html fades out.
  useBootSplashDismiss();
  return <AppRouter />;
}

export default App;

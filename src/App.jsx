import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/layout/Layout';
import { EmergencyCardView } from './views/EmergencyCardView';

/**
 * The emergency card page is matched here, ahead of AuthProvider.
 *
 * There is no router in this app — navigation is tab state — and that is
 * fine for members. But `/id/<token>` has to answer for someone with no
 * account, and mounting AuthProvider first would boot a session, redirect to
 * login, and defeat the purpose. A path check is enough for one public route.
 */
const emergencyToken = (() => {
  const match = window.location.pathname.match(/^\/id\/([A-Za-z0-9_-]{8,})\/?$/);
  return match ? match[1] : null;
})();

function App() {
  if (emergencyToken) return <EmergencyCardView token={emergencyToken} />;

  return (
    <AuthProvider>
      <Layout />
    </AuthProvider>
  );
}

export default App;

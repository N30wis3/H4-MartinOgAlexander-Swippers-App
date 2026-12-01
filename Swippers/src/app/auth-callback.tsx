import { Redirect } from 'expo-router';

/**
 * Where the browser returns after a login. The login service handles the result;
 * this only keeps the navigation from showing a missing page.
 */
export default function AuthCallback() {
  return <Redirect href="/login" />;
}

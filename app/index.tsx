/*
 * YemenChat - Root Index (Auth Guard)
 */

import { AuthRouter } from '@/template';
import { Redirect } from 'expo-router';

export default function RootScreen() {
  return (
    <AuthRouter loginRoute="/login" excludeRoutes={['/login', '/(tabs)', '/(tabs)/index', '/(tabs)/services', '/(tabs)/request', '/(tabs)/contact', '/(tabs)/chat']}>
      <Redirect href="/(tabs)" />
    </AuthRouter>
  );
}

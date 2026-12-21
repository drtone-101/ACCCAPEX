// Every page and API route needs a Neon Auth session, except the sign-in page and the auth API.
import { auth } from './lib/auth.js';

export default auth.middleware({
  loginUrl: '/auth/sign-in',
  publicRoutes: ['/api/admin/bootstrap'],
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|app.css|app.mjs|domain.mjs).*)'],
};

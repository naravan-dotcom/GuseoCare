import 'server-only';

import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import authConfig from '@/auth.config';
import {
  clearLoginFailures,
  isLoginBlocked,
  recordLoginFailure,
} from '@/lib/auth/loginRateLimit';

function rateLimitError() {
  const error = new CredentialsSignin();
  error.code = 'rate_limited';
  return error;
}

function registerFailedLogin(email) {
  recordLoginFailure(email);
  if (isLoginBlocked(email).blocked) {
    throw rateLimitError();
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || '').trim().toLowerCase();
        const password = String(credentials?.password || '');

        if (!email || !password) return null;

        if (isLoginBlocked(email).blocked) {
          throw rateLimitError();
        }

        const result = await pool.query(
          `SELECT user_id, name, email, role, password, token_version, created_at
           FROM users
           WHERE LOWER(email) = $1`,
          [email]
        );
        const user = result.rows[0];

        if (!user) {
          registerFailedLogin(email);
          return null;
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          registerFailedLogin(email);
          return null;
        }

        clearLoginFailures(email);

        return {
          id: String(user.user_id),
          user_id: user.user_id,
          name: user.name,
          email: user.email,
          role: user.role,
          token_version: user.token_version,
        };
      },
    }),
  ],
});

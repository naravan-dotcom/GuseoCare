import 'server-only';

import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import authConfig from '@/auth.config';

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

        const result = await pool.query(
          `SELECT user_id, name, email, role, password, created_at
           FROM users
           WHERE LOWER(email) = $1`,
          [email]
        );
        const user = result.rows[0];

        if (!user) return null;

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return null;

        return {
          id: String(user.user_id),
          user_id: user.user_id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});

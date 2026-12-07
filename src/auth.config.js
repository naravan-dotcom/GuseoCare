if (!process.env.AUTH_SECRET) {
  throw new Error('AUTH_SECRET wajib diisi.');
}

const authConfig = {
  // Edge-safe config dipakai middleware; provider asli ada di src/auth.js.
  providers: [],
  secret: process.env.AUTH_SECRET,
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24,
  },
  trustHost: true,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.user_id = user.user_id;
        token.role = user.role;
        token.token_version = user.token_version ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.user_id = token.user_id;
        session.user.role = token.role;
        session.user.token_version = token.token_version ?? 0;
      }
      return session;
    },
  },
};

export default authConfig;

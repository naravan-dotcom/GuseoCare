const authConfig = {
  // Edge-safe config dipakai middleware; provider asli ada di src/auth.js.
  providers: [],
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
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.user_id = token.user_id;
        session.user.role = token.role;
      }
      return session;
    },
  },
};

export default authConfig;

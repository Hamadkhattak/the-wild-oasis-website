import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { createGuest, getGuest } from "./data-service";

const authConfig = {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  callbacks: {
    authorized({ auth, request }) {
      // automatically directed to a signin page in case of failure
      return !!auth?.user;
    },
    async signIn({ user, account, profile }) {
      try {
        // return true;
        const existingGuest = await getGuest(user.email);
        if (!existingGuest)
          a = await createGuest({ email: user.email, fullName: user.name });
        return true;
      } catch {
        return false;
      }
    },
    async session({ session, user }) {
      //each time session is called out (using await auth) or after each signin

      const guest = await getGuest(session.user.email);
      session.user.guestId = guest.id;

      return session;
      // its important bcz otherwise we get no session once auth is called so ths one is important
    },
  },
  pages: {
    signIn: "/login",
  },
};
export const {
  auth,
  signIn,
  signOut,
  handlers: { GET, POST },
} = NextAuth(authConfig);

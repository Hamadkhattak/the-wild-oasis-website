"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "./auth";
import { getBookings } from "./data-service";
import { getDemoStore } from "./demo-data";
import { supabase } from "./supabase";

const hasGoogleAuth = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

export async function updateGuest(formData) {
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  const nationalID = formData.get("nationalID");
  const [nationality, countryFlag] = formData.get("nationality").split("%");

  if (!/^[a-zA-Z0-9]{6,12}$/.test(nationalID))
    throw new Error("Please provide a valid national ID");

  const updateData = { nationality, countryFlag, nationalID };

  if (!supabase) {
    const store = getDemoStore();
    const guest = store.guests.find((g) => g.id === Number(session.user.guestId));
    if (guest) {
      Object.assign(guest, updateData);
    }
    revalidatePath("/account/profile");
    return;
  }

  const { error } = await supabase
    .from("guests")
    .update(updateData)
    .eq("id", session.user.guestId);

  if (error) {
    throw new Error("Guest could not be updated");
  }
  revalidatePath("/account/profile");
}

export async function signInAction() {
  if (hasGoogleAuth) {
    await signIn("google", { redirectTo: "/account" });
  } else {
    await signIn("demo", { redirectTo: "/account" });
  }
}

export async function createBooking(bookingData, formData) {
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  const newBooking = {
    ...bookingData,
    guestId: session.user.guestId,
    numGuests: Number(formData.get("numGuests")),
    observations: formData.get("observations").slice(0, 1000),
    extrasPrice: 0,
    totalPrice: bookingData.cabinPrice,
    isPaid: false,
    hasBreakfast: false,
    status: "unconfirmed",
  };

  if (!supabase) {
    const store = getDemoStore();
    store.bookings.push({
      id: store.nextBookingId++,
      created_at: new Date().toISOString(),
      ...newBooking,
      cabinId: Number(newBooking.cabinId),
      guestId: Number(newBooking.guestId),
      startDate:
        newBooking.startDate instanceof Date
          ? newBooking.startDate.toISOString()
          : newBooking.startDate,
      endDate:
        newBooking.endDate instanceof Date
          ? newBooking.endDate.toISOString()
          : newBooking.endDate,
    });
    revalidatePath(`/cabins/${bookingData.cabinId}`);
    revalidatePath("/account/reservations");
    redirect("/cabins/thankyou");
  }

  const { error } = await supabase.from("bookings").insert([newBooking]);

  if (error) throw new Error("Booking could not be created");
  revalidatePath(`/cabins/${bookingData.cabinId}`);

  redirect("/cabins/thankyou");
}

export async function deleteBooking(bookingId) {
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  const guestBookings = await getBookings(session.user.guestId);
  const guestBookingIds = guestBookings.map((booking) => booking.id);
  if (!guestBookingIds.includes(bookingId))
    throw new Error("You are not allowed to delete this booking");

  if (!supabase) {
    const store = getDemoStore();
    store.bookings = store.bookings.filter((b) => b.id !== Number(bookingId));
    revalidatePath("/account/reservations");
    return;
  }

  const { error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", bookingId);

  if (error) throw new Error("Booking could not be deleted");

  revalidatePath("/account/reservations");
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function updateBooking(formData) {
  const bookingId = formData.get("bookingId");
  const numGuests = formData.get("numGuests");
  const observations = formData.get("observations");
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  const guestBookings = await getBookings(session.user.guestId);
  const guestBookingIds = guestBookings.map((booking) => booking.id);
  if (!guestBookingIds.includes(Number(bookingId)))
    throw new Error("You are not allowed to edit this booking");

  if (!supabase) {
    const store = getDemoStore();
    const booking = store.bookings.find((b) => b.id === Number(bookingId));
    if (booking) {
      booking.numGuests = Number(numGuests);
      booking.observations = observations;
    }
    revalidatePath("/account/reservations");
    revalidatePath(`/account/reservations/edit/${bookingId}`);
    redirect("/account/reservations");
  }

  const { error } = await supabase
    .from("bookings")
    .update({ numGuests, observations })
    .eq("id", bookingId)
    .select()
    .single();

  if (error) {
    console.error(error);
    throw new Error("Booking could not be updated");
  }
  revalidatePath("/account/reservations");
  revalidatePath(`/account/reservations/edit/${bookingId}`);
  redirect("/account/reservations");
}

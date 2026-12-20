import { eachDayOfInterval } from "date-fns";
import { notFound } from "next/navigation";
import { FALLBACK_COUNTRIES, getDemoStore } from "./demo-data";
import { supabase } from "./supabase";

/////////////
// GET

export async function getCabin(id) {
  if (!supabase) {
    const store = getDemoStore();
    return store.cabins.find((c) => c.id === Number(id)) || null;
  }

  const { data, error } = await supabase
    .from("cabins")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error(error);
  }

  return data;
}

export async function getCabinPrice(id) {
  if (!supabase) {
    const store = getDemoStore();
    const cabin = store.cabins.find((c) => c.id === Number(id));
    if (!cabin) notFound();
    return { regularPrice: cabin.regularPrice, discount: cabin.discount };
  }

  const { data, error } = await supabase
    .from("cabins")
    .select("regularPrice, discount")
    .eq("id", id)
    .single();

  if (error) {
    console.error(error);
    notFound();
  }

  return data;
}

export const getCabins = async function () {
  if (!supabase) {
    const store = getDemoStore();
    return [...store.cabins].sort((a, b) => a.name.localeCompare(b.name));
  }

  const { data, error } = await supabase
    .from("cabins")
    .select("id, name, maxCapacity, regularPrice, discount, image")
    .order("name");
  await new Promise((res) => setTimeout(res, 2000));

  if (error) {
    console.error(error);
    throw new Error("Cabins could not be loaded");
  }

  return data;
};

// Guests are uniquely identified by their email address
export async function getGuest(email) {
  if (!supabase) {
    const store = getDemoStore();
    return store.guests.find((g) => g.email === email) || null;
  }

  const { data } = await supabase
    .from("guests")
    .select("*")
    .eq("email", email)
    .single();

  return data;
}

export async function getBooking(id) {
  if (!supabase) {
    const store = getDemoStore();
    const booking = store.bookings.find((b) => b.id === Number(id));
    if (!booking) throw new Error("Booking could not get loaded");
    return booking;
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error(error);
    throw new Error("Booking could not get loaded");
  }

  return data;
}

export async function getBookings(guestId) {
  if (!supabase) {
    const store = getDemoStore();
    return store.bookings
      .filter((b) => b.guestId === Number(guestId))
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
      .map((b) => {
        const cabin = store.cabins.find((c) => c.id === b.cabinId);
        return {
          id: b.id,
          created_at: b.created_at,
          startDate: b.startDate,
          endDate: b.endDate,
          numNights: b.numNights,
          numGuests: b.numGuests,
          totalPrice: b.totalPrice,
          guestId: b.guestId,
          cabinId: b.cabinId,
          cabins: cabin ? { name: cabin.name, image: cabin.image } : { name: "Unknown", image: "/cabins/cabin-001.jpg" },
        };
      });
  }

  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, created_at, startDate, endDate, numNights, numGuests, totalPrice, guestId, cabinId, cabins(name, image)"
    )
    .eq("guestId", guestId)
    .order("startDate");

  if (error) {
    console.error(error);
    throw new Error("Bookings could not get loaded");
  }

  return data;
}

export async function getBookedDatesByCabinId(cabinId) {
  let today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayIso = today.toISOString();

  if (!supabase) {
    const store = getDemoStore();
    const relevant = store.bookings.filter(
      (b) =>
        b.cabinId === Number(cabinId) &&
        (b.startDate >= todayIso || b.status === "checked-in")
    );
    return relevant
      .map((booking) =>
        eachDayOfInterval({
          start: new Date(booking.startDate),
          end: new Date(booking.endDate),
        })
      )
      .flat();
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("cabinId", cabinId)
    .or(`startDate.gte.${todayIso},status.eq.checked-in`);

  if (error) {
    console.error(error);
    throw new Error("Bookings could not get loaded");
  }

  const bookedDates = data
    .map((booking) => {
      return eachDayOfInterval({
        start: new Date(booking.startDate),
        end: new Date(booking.endDate),
      });
    })
    .flat();

  return bookedDates;
}

export async function getSettings() {
  if (!supabase) {
    return { ...getDemoStore().settings };
  }

  const { data, error } = await supabase.from("settings").select("*").single();

  if (error) {
    console.error(error);
    throw new Error("Settings could not be loaded");
  }

  return data;
}

export async function getCountries() {
  try {
    const res = await fetch(
      "https://restcountries.com/v2/all?fields=name,flag"
    );
    if (!res.ok) return FALLBACK_COUNTRIES;
    const countries = await res.json();
    return Array.isArray(countries) && countries.length > 0
      ? countries
      : FALLBACK_COUNTRIES;
  } catch {
    return FALLBACK_COUNTRIES;
  }
}

/////////////
// CREATE

export async function createGuest(newGuest) {
  if (!supabase) {
    const store = getDemoStore();
    const guest = {
      id: store.nextGuestId++,
      ...newGuest,
    };
    store.guests.push(guest);
    return guest;
  }

  const { data, error } = await supabase.from("guests").insert([newGuest]);

  if (error) {
    console.error(error);
    throw new Error("Guest could not be created");
  }

  return data;
}

export async function createBooking(newBooking) {
  if (!supabase) {
    const store = getDemoStore();
    const booking = {
      id: store.nextBookingId++,
      created_at: new Date().toISOString(),
      ...newBooking,
    };
    store.bookings.push(booking);
    return booking;
  }

  const { data, error } = await supabase
    .from("bookings")
    .insert([newBooking])
    .select()
    .single();

  if (error) {
    console.error(error);
    throw new Error("Booking could not be created");
  }

  return data;
}

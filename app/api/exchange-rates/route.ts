import { NextResponse } from "next/server";
import { getExchangeRates } from "@/lib/exchange-rates";

export async function GET() {
  try {
    const data = await getExchangeRates();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Kurs ma'lumotlarini olishning iloji bo'lmadi" },
      { status: 502 },
    );
  }
}

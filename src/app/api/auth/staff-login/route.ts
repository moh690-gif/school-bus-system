import { NextResponse } from "next/server";

interface LoginRequestBody {
  portal?: "admin" | "driver";
  username?: string;
  password?: string;
  configuredCredentials?: {
    generalManager?: { username?: string; password?: string };
    accountant?: { username?: string; password?: string };
    driver?: { username?: string; password?: string };
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LoginRequestBody;
    const portal = body.portal;
    const cleanUser = String(body.username ?? "").trim().toLowerCase();
    const cleanPass = String(body.password ?? "").trim();

    if (!portal || !cleanUser || !cleanPass) {
      return NextResponse.json(
        { ok: false, error: "بيانات الدخول ناقصة." },
        { status: 400 }
      );
    }

    const gmUser = (
      process.env.ADMIN_USERNAME ||
      body.configuredCredentials?.generalManager?.username ||
      "admin"
    )
      .trim()
      .toLowerCase();
    const gmPass = (
      process.env.ADMIN_PASSWORD ||
      body.configuredCredentials?.generalManager?.password ||
      "1234"
    ).trim();

    const accUser = (
      process.env.ACCOUNTANT_USERNAME ||
      body.configuredCredentials?.accountant?.username ||
      "acc"
    )
      .trim()
      .toLowerCase();
    const accPass = (
      process.env.ACCOUNTANT_PASSWORD ||
      body.configuredCredentials?.accountant?.password ||
      "1234"
    ).trim();

    const drvUser = (
      process.env.DRIVER_USERNAME ||
      body.configuredCredentials?.driver?.username ||
      "driver"
    )
      .trim()
      .toLowerCase();
    const drvPass = (
      process.env.DRIVER_PASSWORD ||
      body.configuredCredentials?.driver?.password ||
      "1234"
    ).trim();

    if (portal === "admin") {
      if (cleanUser === gmUser && cleanPass === gmPass) {
        return NextResponse.json({
          ok: true,
          role: "general_manager",
          activeViewRole: "general_manager",
          username: body.configuredCredentials?.generalManager?.username || "admin",
          displayName: "المدير العام",
        });
      }

      const matchesAccountant =
        cleanUser === accUser || (accUser === "acc" && cleanUser === "accountant");
      if (matchesAccountant && cleanPass === accPass) {
        return NextResponse.json({
          ok: true,
          role: "accountant",
          activeViewRole: "accountant",
          username: body.configuredCredentials?.accountant?.username || "acc",
          displayName: "المحاسب المالي",
        });
      }

      return NextResponse.json(
        { ok: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة." },
        { status: 401 }
      );
    }

    if (portal === "driver" && cleanUser === drvUser && cleanPass === drvPass) {
      return NextResponse.json({
        ok: true,
        role: "driver",
        username: body.configuredCredentials?.driver?.username || "driver",
        displayName: "سائق الحافلة",
      });
    }

    return NextResponse.json(
      { ok: false, error: "بيانات الدخول غير صحيحة." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "تعذر معالجة طلب تسجيل الدخول." },
      { status: 500 }
    );
  }
}

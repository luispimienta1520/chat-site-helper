import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

function sameSecret(received: string, expected: string): boolean {
  const normalizedReceived = received.trim();
  const normalizedExpected = expected.trim();
  if (normalizedReceived.length !== normalizedExpected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < normalizedExpected.length; i++) {
    mismatch |= normalizedReceived.charCodeAt(i) ^ normalizedExpected.charCodeAt(i);
  }
  return mismatch === 0;
}

export const createTeacherAccount = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    email: z.string().email().max(254),
    password: z.string().min(12).max(128),
    bootstrapCode: z.string().min(1).max(256),
  }))
  .handler(async ({ data }) => {
    const expectedCode = process.env["TEACHER_BOOTSTRAP_CODE"];
    const expectedEmail = process.env["TEACHER_BOOTSTRAP_EMAIL"]?.trim().toLowerCase();
    const email = data.email.trim().toLowerCase();

    if (!expectedCode || !expectedEmail) {
      throw new Error(
        "La creación inicial de la cuenta no está configurada. El administrador debe definir TEACHER_BOOTSTRAP_EMAIL y TEACHER_BOOTSTRAP_CODE en los secretos del proyecto Lovable.",
      );
    }
    if (email !== expectedEmail || !sameSecret(data.bootstrapCode, expectedCode)) {
      throw new Error("Correo o código de configuración incorrecto.");
    }
    if (data.password.length < 12) {
      throw new Error("Usa una contraseña de al menos 12 caracteres.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: teachers, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "teacher")
      .limit(1);
    if (roleError) throw new Error("No se pudo comprobar el estado de la cuenta docente.");
    if (teachers?.length) {
      throw new Error("La cuenta docente ya está configurada. Inicia sesión o solicita acceso al administrador.");
    }

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      throw new Error(createError?.message ?? "No se pudo crear la cuenta docente.");
    }

    // Be safe if an older database still has the legacy auth.users trigger that
    // assigns this role during createUser(). In that case, the role already
    // exists and a plain insert would fail on the (user_id, role) constraint.
    const { error: assignError } = await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: created.user.id, role: "teacher" },
        { onConflict: "user_id,role", ignoreDuplicates: true },
      );
    if (assignError) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error("No se pudo asignar el rol docente. No se creó la cuenta.");
    }

    return { created: true };
  });

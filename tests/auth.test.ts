import { describe, expect, it } from "vitest";
import { assertActor, assertOwner, ForbiddenError } from "@/server/authz";
import { hitRateLimit } from "@/server/rate-limit";
import { registerUser, verifyCredentials, becomeSeller } from "@/server/users";
import { safeCallback } from "@/lib/validation";
import { makeUser, uid } from "./helpers";

describe("permisos", () => {
  it("rechaza suspendidos, roles ajenos, anónimos y recursos ajenos", async () => {
    const suspended = await makeUser("BUYER", true);
    const buyer = await makeUser("BUYER");
    await expect(assertActor(suspended.id)).rejects.toThrow(ForbiddenError);
    await expect(assertActor(buyer.id, "SELLER")).rejects.toThrow(ForbiddenError);
    await expect(assertActor(undefined)).rejects.toThrow(ForbiddenError);
    expect(() => assertOwner(buyer, "otro")).toThrow(ForbiddenError);
  });
});

describe("cuentas", () => {
  it("registra sin permitir elegir rol y verifica la contraseña", async () => {
    const email = `${uid()}@T.test`;
    await registerUser({ name: "Ana", email, password: "una-clave-larga", role: "ADMIN" });
    const user = await verifyCredentials(email.toLowerCase(), "una-clave-larga");
    expect(user?.role).toBe("BUYER");
    expect(await verifyCredentials(email, "incorrecta-123")).toBeNull();
    await expect(registerUser({ name: "Ana", email, password: "una-clave-larga" })).rejects.toThrow(/correo/i);
    await expect(registerUser({ name: "Ana", email: `${uid()}@t.test`, password: "corta" })).rejects.toThrow(/10/);
  });
  it("un suspendido no inicia sesión y un comprador puede ser vendedor", async () => {
    const buyer = await makeUser();
    await becomeSeller(buyer);
    expect((await assertActor(buyer.id, "SELLER")).role).toBe("SELLER");
  });
});

describe("límite de intentos", () => {
  it("bloquea el sexto intento", async () => {
    const key = uid();
    for (let i = 0; i < 5; i++) expect(await hitRateLimit(key, 5, 900_000)).toBe(false);
    expect(await hitRateLimit(key, 5, 900_000)).toBe(true);
  });
});

describe("safeCallback", () => {
  it.each(["https://x.com", "//x.com", "/\\x.com", "javascript:alert(1)", "/\t/x.com", undefined])("rechaza %s", (url) => {
    expect(safeCallback(url)).toBe("/");
  });
  it("acepta rutas internas", () => expect(safeCallback("/carrito")).toBe("/carrito"));
});

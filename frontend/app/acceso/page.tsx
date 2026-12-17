import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function AccessPage() {
  // código nuevo edizon
  return <LoginForm recovery={process.env.BUSTOS_PASSWORD_RECOVERY_AVAILABLE !== "false"} />;
}

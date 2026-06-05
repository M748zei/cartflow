import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      title="Créer votre compte"
      subtitle="Connectez votre boutique Chariow et démarrez en moins d'une minute"
    >
      <RegisterForm />
    </AuthSplitLayout>
  );
}

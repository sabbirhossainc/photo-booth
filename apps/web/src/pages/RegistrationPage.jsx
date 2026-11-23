import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import RegistrationForm from "../components/auth/RegistrationForm";
import { LOGIN_ROUTE } from "../consts";

const RegistrationPage = () => {
  const location = useLocation();

  return (
    <AuthLayout
      title="Create your account"
      seoTitle="Sign up"
      subtitle="Sign up to share photos and see what everyone's up to."
      footer={
        <>
          Have an account?{" "}
          <Link to={LOGIN_ROUTE} state={location.state} className="font-semibold text-accent-ink hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <RegistrationForm />
    </AuthLayout>
  );
};

export default RegistrationPage;

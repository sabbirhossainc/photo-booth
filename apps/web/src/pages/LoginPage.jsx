import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import LoginForm from "../components/auth/LoginForm";
import { REGISTER_ROUTE } from "../consts";
import { fromLocation } from "../utils/returnTo";

const LoginPage = () => {
  const location = useLocation();
  const notice = location.state?.notice; // e.g. "Password updated" after a reset

  return (
    <AuthLayout
      title="Log in"
      seoTitle="Log in"
      subtitle="Welcome back. Share and see photos from people you like."
      footer={
        <>
          Don't have an account?{" "}
          <Link to={REGISTER_ROUTE} state={fromLocation(location)} className="font-semibold text-accent-ink hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-surface-2 px-3 py-2 text-sm font-medium">
          {notice}
        </p>
      )}
      <LoginForm />
    </AuthLayout>
  );
};

export default LoginPage;

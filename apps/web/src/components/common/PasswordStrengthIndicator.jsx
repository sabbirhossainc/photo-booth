const PasswordStrengthIndicator = ({ strength }) => {
  return (
    <div className="flex w-full h-1 mb-1">
      <div
        className={`password-strength w-1/4 ${
          strength >= 1 ? "bg-red-500" : "bg-gray-200"
        }`}
      />
      <div
        className={`password-strength w-1/4 ${
          strength >= 2 ? "bg-orange-500" : "bg-gray-200"
        }`}
      />
      <div
        className={`password-strength w-1/4 ${
          strength >= 3 ? "bg-yellow-500" : "bg-gray-200"
        }`}
      />
      <div
        className={`h-full flex-1 w-1/4 ${
          strength >= 4 ? "bg-green-500" : "bg-gray-200"
        }`}
      />
    </div>
  );
};

export default PasswordStrengthIndicator;

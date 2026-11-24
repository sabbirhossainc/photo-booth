const ModalWrapper = ({ children }) => {
  return (
    <div className="flex items-center justify-center min-h-screen use-backdrop">
      {children}
    </div>
  );
};

export default ModalWrapper;

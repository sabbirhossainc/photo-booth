import AdditionalOptions from "./_components/AdditionalOptions";
import CaptionSection from "./_components/CaptionSection";
import UserInfo from "./_components/UserInfo";

const RightSIde = () => {
  return (
    <div className="w-full md:w-1/2 bg-white flex flex-col">
      <UserInfo />
      <CaptionSection />
      <AdditionalOptions />
    </div>
  );
};

export default RightSIde;

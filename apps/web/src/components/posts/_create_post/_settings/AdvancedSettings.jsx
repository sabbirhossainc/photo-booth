import { ArrowDown } from "../actions/Accessibility";

const AdvancedSettings = () => {
  return (
    <button className="flex items-center justify-between p-4 border-b">
      <span className="text-base text-gray-600">Advanced settings</span>
      <ArrowDown />
    </button>
  );
};

export default AdvancedSettings;

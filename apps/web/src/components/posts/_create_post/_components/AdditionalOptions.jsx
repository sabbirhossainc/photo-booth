import AdvancedSettings from "../_settings/AdvancedSettings";
import AddCollaborators from "../actions/AddCollaborators";
import Accessibility from "../actions/Accessibility";
import AddLocation from "../actions/AddLocation";

const AdditionalOptions = () => {
  return (
    <div className="flex flex-col">
      <AddLocation />
      <AddCollaborators />
      <Accessibility />
      <AdvancedSettings />
    </div>
  );
};

export default AdditionalOptions;

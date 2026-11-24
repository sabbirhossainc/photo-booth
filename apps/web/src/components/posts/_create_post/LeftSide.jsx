import { useState } from "react";
import { usePost } from "../../../hooks";
import { Cross } from "../../../utils/svgs";

const LeftSide = () => {
  const [imageSrc, setImageSrc] = useState(null);
  const { setNewPost } = usePost();

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageSrc(reader.result);
        setNewPost((prev) => ({ ...prev, image: file }));
      };
      reader.readAsDataURL(file);
    } else {
      alert("Please give a valid image!");
      setImageSrc(null);
    }
  };

  const triggerFileInput = () => {
    document.getElementById("imageUploadInput").click();
  };

  return (
    <div className="w-full md:w-1/2 bg-gray-100 flex items-center justify-center relative">
      <input
        type="file"
        id="imageUploadInput"
        accept="image/*"
        className="hidden"
        onChange={handleImageChange}
      />

      {imageSrc && (
        <div className="relative">
          <span
            className="absolute right-2 top-2 cursor-pointer"
            onClick={() => setImageSrc(null)}
          >
            <Cross className="h-5 w-5"/>
          </span>
          <img
            src={imageSrc || ""}
            alt="Upload preview"
            className="image-preview"
          />
        </div>
      )}

      {/* <!-- Tag People Button --> */}
      {!imageSrc && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <button
            className="bg-black bg-opacity-75 text-white text-sm py-1 px-3 rounded-md cursor-pointer"
            onClick={triggerFileInput}
          >
            Click photo to tag people
          </button>
        </div>
      )}
    </div>
  );
};

export default LeftSide;

import Notification from "./Notification";

const NotificationList = ({ notifications }) => {
  const likes = notifications.filter((n) => n.type === "like");
  const comments = notifications.filter((n) => n.type === "comment");

  return (
    <div className="notifications-list">
      {likes.length > 0 && (
        <>
          <Section section="Like" />
          {likes.map((notification) => (
            <Notification key={notification._id} data={notification} />
          ))}
        </>
      )}

      {comments.length > 0 && (
        <>
          <Section section="Comment" />
          {comments.map((notification) => (
            <Notification key={notification._id} data={notification} />
          ))}
        </>
      )}
      {/* <!-- Padding at bottom for scroll --> */}
      <div className="h-20"></div>
    </div>
  );
};

export default NotificationList;

const Section = ({ section }) => {
  return (
    <div className="px-4 py-3 border-b border-gray-100">
      <h2 className="text-base font-semibold">{section}</h2>
    </div>
  );
};

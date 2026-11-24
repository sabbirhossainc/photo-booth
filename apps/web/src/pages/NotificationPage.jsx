import { useEffect, useState } from "react";
import NotificationList from "../components/notificaion/NotificationList";
import { useAxios, useDialog } from "../hooks";
import { HOME_ROUTE, POSTS_NOTIFICATION_ENDPOINT } from "../consts";
import { useLocation } from "react-router-dom";
import ToastDialog from "../components/modals/ToastDialog";
import Loading from "../components/common/Loading";

const NotificationPage = () => {
  const { api } = useAxios();

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const location = useLocation();

  useEffect(() => {
    const fetchAllNotification = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(POSTS_NOTIFICATION_ENDPOINT);
        console.log(
          "🚀 ~ fetchAllNotification ~ response:",
          response.statusText
        );

        if (response.status === 200) {
          setNotifications(response.data);
          setLoading(false);
        }
      } catch ({ response }) {
        setError(response?.data?.message);
        setLoading(false);
      }
    };
    fetchAllNotification();
  }, [api, location.key]);

  useDialog({
    trigger: error,
    destination: HOME_ROUTE,
    jsx: <ToastDialog message={error} type="error" />,
  });

  if (loading) {
    return <Loading text="Fetching your Notification data..." />;
  }

  if (error) return null;

  return (
    <div className="notifications-container">
      <Header />
      <NotificationList notifications={notifications} />
    </div>
  );
};

export default NotificationPage;

const Header = () => {
  return (
    <header className="sticky top-0 bg-white z-10">
      <div className="flex items-center justify-between p-4">
        <h1 className="text-lg font-semibold">Notifications</h1>
      </div>
    </header>
  );
};

export const getDateDifferenceFromNow = (fromDate) => {
  let difference = new Date().getTime() - new Date(fromDate).getTime();

  difference = difference / 1000;
  let hourDifference = Math.floor(difference / 3600);
  difference -= hourDifference * 3600;
  let minuteDifference = Math.floor(difference / 60);
  difference -= minuteDifference * 60;

  let moment;

  if (hourDifference > 0) {
    moment = `${hourDifference}h`;
  }

  if (minuteDifference > 0) {
    moment = moment ? `${moment} ${minuteDifference}m` : `${minuteDifference}m`;
  }

  if (difference) {
    moment = moment
      ? `${moment} ${Math.round(difference)}s`
      : `${Math.round(difference)}s`;
  }

  return moment;
};

export const formatRelativeTime = (dateString) => { 
  const now = new Date();
  const past = new Date(dateString); 
  const seconds = Math.floor((now - past) / 1000);

  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(seconds / 3600);
  const days = Math.floor(seconds / 86400);
  const weeks = Math.floor(seconds / 604800);
  const months = Math.floor(seconds / 2592000);
  const years = Math.floor(seconds / 31536000);

  if (seconds < 60) {
    return `${seconds} second${seconds !== 1 ? "s" : ""} ago`;
  } else if (seconds < 3600) {
    return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;
  } else if (seconds < 86400) {
    return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  } else if (seconds < 604800) {
    return `${days} day${days !== 1 ? "s" : ""} ago`;
  } else if (seconds < 2592000) {
    return `${weeks} week${weeks !== 1 ? "s" : ""} ago`;
  } else if (seconds < 31536000) {
    return `${months} month${months !== 1 ? "s" : ""} ago`;
  } else {
    return `${years} year${years !== 1 ? "s" : ""} ago`;
  }
};

export const formatDateTime = (isoString) => {
  const date = new Date(isoString);

  const options = {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };

  return date.toLocaleString("en-US", options);
};

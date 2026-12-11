const formatWhen = (value) => {
  const at = new Date(value);

  if (Number.isNaN(at.getTime())) {
    return '';
  }

  return `${at.toLocaleDateString()}, ${at.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
};

export default formatWhen;

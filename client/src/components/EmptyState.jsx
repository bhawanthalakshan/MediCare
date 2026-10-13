import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ title = 'No items found', message = 'There are no records to display at this time.', icon, children }) => {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        {icon || <Inbox size={24} />}
      </div>
      <h4 className="empty-state-title">{title}</h4>
      <p className="empty-state-desc">{message}</p>
      {children}
    </div>
  );
};

export default EmptyState;

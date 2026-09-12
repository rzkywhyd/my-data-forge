const computedColumn = [
  {
    code: "bonus",
    label: "Bonus",
    type: "calculation",
    dependencies: ["salary"],
    calculation: {
      operator: "multiply",
      value: 0.2,
    },
  },

  {
    code: "manager_status",
    label: "Manager Status",
    type: "flag",
    dependencies: ["manager_name"],
    flag: {
      conditions: [
        {
          operator: "not_null",
          field: "manager_name",
          label: "Managed",
        },
        {
          operator: "is_null",
          field: "manager_name",
          label: "Need Manager",
        },
      ],
      default_label: "Unknown",
    },
  },

  {
    code: "edit_button",
    label: "Edit",
    type: "button",
    dependencies: ["id"],
    button: {
      label: "Edit",
      icon: "pencil",
      action: "edit",
    },
  },
];

module.exports = computedColumn;

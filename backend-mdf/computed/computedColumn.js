// const computedColumn = [
//   {
//     code: "bonus",
//     label: "Bonus",
//     type: "calculation",
//     dependencies: ["salary"],
//     calculation: {
//       operator: "multiply",
//       value: 0.2,
//     },
//   },

//   {
//     code: "manager_status",
//     label: "Manager Status",
//     type: "flag",
//     dependencies: ["manager_name"],
//     flag: {
//       conditions: [
//         {
//           operator: "not_null",
//           field: "manager_name",
//           label: "Managed",
//         },
//         {
//           operator: "is_null",
//           field: "manager_name",
//           label: "Need Manager",
//         },
//       ],
//       default_label: "Unknown",
//     },
//   },

//   {
//     code: "edit_button",
//     label: "Edit",
//     type: "button",
//     dependencies: ["id"],
//     button: {
//       label: "Edit",
//       icon: "pencil",
//       action: "edit",
//     },
//   },
// ];

// module.exports = computedColumn;

const computedColumn = [
  {
    code: "bonus",
    label: "Bonus",
    type: "calculation",
    dependencies: ["salary"],
    calculation: {
      operator: "multiply",
      operands: [
        {
          type: "column",
          field: "salary",
        },
        {
          type: "number",
          value: 0.2,
        },
      ],
    },
  },

  {
    code: "full_name",
    label: "Full Name",
    type: "text",
    dependencies: ["firstname", "lastname"],
    text: {
      parts: [
        {
          type: "column",
          field: "firstname",
        },
        {
          type: "column",
          field: "lastname",
        },
      ],
      separator: " ",
    },
  },

  {
    code: "active_flag",
    label: "Active?",
    type: "conditional",
    dependencies: ["status"],
    conditional: {
      conditions: [
        {
          field: "status",
          operator: "equals",
          value: "Active",
          result: "Yes",
        },
      ],
      defaultResult: "No",
    },
  },

  {
    code: "manager_status",
    label: "Manager Status",
    type: "conditional",
    dependencies: ["manager_name"],
    conditional: {
      conditions: [
        {
          field: "manager_name",
          operator: "is_null",
          result: "Need Manager",
        },
      ],
      defaultResult: "Managed",
    },
  },

  {
    code: "employment_status",
    label: "Employment Status",
    type: "status",
    dependencies: ["status"],
    status: {
      field: "status",
      values: [
        {
          value: "Active",
          label: "Active",
          style: {
            variant: "success",
            icon: "circle-check",
          },
        },
        {
          value: "Pending",
          label: "Pending",
          style: {
            variant: "warning",
            icon: "clock",
          },
        },
        {
          value: "Inactive",
          label: "Inactive",
          style: {
            variant: "danger",
            icon: "circle-x",
          },
        },
      ],
      defaultValue: {
        label: "Unknown",
        style: {
          variant: "neutral",
          icon: "circle-help",
        },
      },
    },
  },

  {
    code: "age",
    label: "Age",
    type: "date",
    dependencies: ["birth_date"],
    date: {
      field: "birth_date",
      operation: "age",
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

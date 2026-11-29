<?php
return [
    "dashboard" => [
        "view" => "cp_admin",
        "title" => "لوحة المسوق",
        "js" => ["raphael.min.js", "world_countries.min.js", "Chart.min.js", "dashboard2.js", "inventoryMatrix.js", "marketerStock.js"]
    ],
    "Profile" => [
        "view" => "Profile",
        "title" => "الملف الشخصى",
        "js" => []
    ],
    "NewOrder" => [
        "view" => "Neworder",
        "title" => "أمر جديد",
        "js" => ["selectProduct.js","inventoryMatrix.js","addressParser.js","sreach_client.js","newOrderShop.js"],
        "css" => ["neworder-shop.css"]
    ],
    "EditOrder" => [
        "view" => "Neworder",
        "title" => "تحرير امر البيع",
        "js" => ["selectProduct.js","inventoryMatrix.js","addressParser.js","sreach_client.js","newOrderShop.js"],
        "css" => ["neworder-shop.css"]
    ],
    "ListOrdersMarketer" => [
        "view" => "viewOrders",
        "title" => "طلبات العملاء",
        "js" => ["filterOrderList.js","viewOrders.js","viewOrderData.js","DatatablesFromObject.js"]
    ],
    "MyEarnings" => [//AccountStatementMarketer
        "view" => "AccountStatementReport",
        "title" => "كشف حساب المسوقين",
        "js" => []
    ]
];


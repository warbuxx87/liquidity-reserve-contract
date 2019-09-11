DApp = {
    web3Provider: null,
    factoryContract: null,
    reserveContract: null,
    alkemiTokenContract: null,
    currentAccount: null,
    table: null,
    reserves: {},

    // set to true to use with local blockchain
    development: false,
    //Rinkeby:
    factoryAddress: "0xe47684d658872fbde11c82036099a12c066c4fa3",
    tokenAddress: "***REMOVED***",

    init: function() {
        console.log("[x] Initializing DApp.");
        this.initWeb3();
        this.initContract();
    },

    /**************************************************************************
     * Smart Contracts interaction methods.
     *************************************************************************/

    initWeb3: function() {
        // Is there is an injected web3 instance?
        if (typeof web3 !== 'undefined') {
          DApp.web3Provider = web3.currentProvider;
        } else {
          // If no injected web3 instance is detected, fallback to the TestRPC
          DApp.web3Provider = new Web3.providers.HttpProvider('http://localhost:9545');
        }
        web3 = new Web3(DApp.web3Provider);
        console.log("[x] web3 object initialized.");
    },

    getFactoryContract: function(){
        if(DApp.development)
            return DApp.factoryContract.deployed();
        else
            return DApp.factoryContract.at(DApp.factoryAddress);
    },

    getAlkemiTokenContract: function(){
        if(DApp.development)
            return DApp.alkemiTokenContract.deployed();
        else
            return DApp.alkemiTokenContract.at(DApp.tokenAddress);
    },

    /**
     *  TODO: Rewrite to use promises.
     */
    initContract: function(){
        $.getJSON('contracts/LiquidityReserveFactory.json', function(factoryContract){
            DApp.factoryContract = TruffleContract(factoryContract);
            DApp.factoryContract.setProvider(DApp.web3Provider);
            console.log("[x] LiquidityReserveFactory contract initialized.");

            //hardcoding AlkemiToken for simplicity
            $.getJSON('contracts/AlkemiToken.json', function(alkemiTokenContract){
                DApp.alkemiTokenContract = TruffleContract(alkemiTokenContract);
                DApp.alkemiTokenContract.setProvider(DApp.web3Provider);
                console.log("[x] AlkemiToken contract initialized.");

                $.getJSON('contracts/LiquidityReserve.json', function(reserveContract){
                    DApp.reserveContract = TruffleContract(reserveContract)
                    DApp.reserveContract.setProvider(DApp.web3Provider);
                    console.log("[x] LiquidityReserve contract initialized.");

                    web3.eth.getAccounts(function(error, accounts) {
                        if (error) {
                            console.error(error);
                        } else {
                            DApp.currentAccount = accounts[0];
                            console.log("[x] Using account", DApp.currentAccount);
                            DApp.initCreateReserveForm();
                            DApp.prefillCreateReserveForm();
                            DApp.initTable();
                            DApp.loadReserves();
                            DApp.initTopupReserveForm();
                            DApp.initClaimForm();
                        }
                    });
                });
            });
        });
    },



    loadReserves: function(){
        if(DApp.development) {
            DApp.factoryContract.deployed()
                .then(function(factoryInstance){
                    return factoryInstance.getReserves(DApp.currentAccount);
                })
                .then(function(reserveAddresses){
                    console.log("[x] Number of existing reserves:", reserveAddresses.length);
                    reserveAddresses.forEach(DApp.loadSingleReserve);
                });
        } else {
            DApp.factoryContract.at(DApp.factoryAddress)
                .then(function(factoryInstance){
                    return factoryInstance.getReserves(DApp.currentAccount);
                })
                .then(function(reserveAddresses){
                    console.log("[x] Number of existing reserves:", reserveAddresses.length);
                    reserveAddresses.forEach(DApp.loadSingleReserve);
                });
        }
    },

    loadSingleReserve: function(reserveAddress){
        DApp.reserveContract.at(reserveAddress)
            .then(function(reserveInstance){
                return reserveInstance.info();
            })
            .then(function(info){
                var from        = info[0];
                var to          = info[1];
                var unlockDate  = info[2].toNumber();
                var createdAt   = info[3].toNumber();
                var ether       = info[4].toNumber();
                //
                DApp.addReserveToTable(from, to, reserveAddress, createdAt, unlockDate);
                DApp.addFundsToReserve(reserveAddress, 'wei', ether);
            });

        // Load Alkemi reserves.
        DApp.getAlkemiTokenContract()
            .then(function(tokenInstance){
                return tokenInstance.balanceOf(reserveAddress);
            })
            .then(function(info){
                var amount = info.toNumber();
                DApp.addFundsToReserve(reserveAddress, 'alkemitoken', amount);
            });
    },


    createNewReserve: function(receiverAddress, ethAmount, unlockDate){
        if(DApp.development) {
            DApp.factoryContract.deployed()
                .then(function(factoryInstance){
                    var tx = {
                        from: DApp.currentAccount,
                        value: web3.toWei(ethAmount, "ether")
                    };
                    return factoryInstance.newLiquidityReserve(receiverAddress, unlockDate, tx);
                })
                .then(function(tx){
                    var createdEvent = tx.logs[0].args;
                    var from        = createdEvent.from;
                    var to          = createdEvent.to;
                    var reserve      = createdEvent.reserve;
                    var unlockDate  = createdEvent.unlockDate.toNumber();
                    var createdAt   = createdEvent.createdAt.toNumber();
                    var ether       = createdEvent.amount.toNumber();

                    DApp.addFundsToReserve(reserve, 'wei', ether);
                    DApp.addReserveToTable(from, to, reserve, createdAt, unlockDate);
                });
        } else {
                DApp.factoryContract.at(DApp.factoryAddress)
                    .then(function(factoryInstance){
                        var tx = {
                            from: DApp.currentAccount,
                            value: web3.toWei(ethAmount, "ether")
                        };
                        return factoryInstance.newLiquidityReserve(receiverAddress, unlockDate, tx);
                    })
                    .then(function(tx){
                        var createdEvent = tx.logs[0].args;
                        var from        = createdEvent.from;
                        var to          = createdEvent.to;
                        var reserve      = createdEvent.reserve;
                        var unlockDate  = createdEvent.unlockDate.toNumber();
                        var createdAt   = createdEvent.createdAt.toNumber();
                        var ether       = createdEvent.amount.toNumber();

                        DApp.addFundsToReserve(reserveAddress, 'wei', ether);
                        DApp.addReserveToTable(from, to, reserve, createdAt, unlockDate);
                    });
        }
    },

    claimFunds: function(reserveAddress, currency){
        if(currency === "ether") {
            DApp.reserveContract.at(reserveAddress)
                .then(function(reserveInstance){
                    return reserveInstance.withdraw({from: DApp.currentAccount});
                })
                .then(function(tx){
                    var withdrawEvent = tx.logs[0].args;
                    var amount = withdrawEvent["amount"].toNumber();
                    DApp.addFundsToReserve(reserveAddress, 'wei', (-1)*amount);
                });
        } else if (currency == "alkemitoken") {
        DApp.getAlkemiTokenContract()
            .then(function(tokenInstance) {
                console.log("ADDRESS", tokenInstance.address);
                DApp.reserveContract.at(reserveAddress)
                    .then(function(reserveInstance){
                        //gas given by reserveInstance.withdrawTokens.estimateGas(1); 33322
                        var gas = 80000;
                        return reserveInstance.withdrawTokens(tokenInstance.address, {from: DApp.currentAccount, gas: gas});
                    })
                    .then(function(tx){
                        console.log("11111", tx);
                        var withdrawEvent = tx.logs[0].args;
                        console.log("****", withdrawEvent["amount"].toNumber());
                        var amount = withdrawEvent["amount"].toNumber();
                        DApp.addFundsToReserve(reserveAddress, 'alkemitoken', (-1)*amount);
                    })
                    ;
            })
        }
    },

    topupReserve: function(reserveAddress, amount, currency){
        if(currency === "ether") {
            console.log("Topup with plain old Ether");
            DApp.reserveContract.at(reserveAddress)
                .then(function(reserveInstance){
                    return reserveInstance.send(web3.toWei(amount, "ether"), {from: DApp.currentAccount});
                })
                .then(function(tx){
                    console.log(tx);
                    createdEvent = tx.logs[0].args;
                    var from   = createdEvent.from;
                    var amount = createdEvent.amount.toNumber();

                    DApp.addFundsToReserve(reserveAddress, 'wei', amount);
                });
        } else if(currency === "alkemitoken") {
            console.log("Topup Alkemi Token");
            DApp.getAlkemiTokenContract()
                .then(function(tokenInstance){
                    return tokenInstance.transfer(reserveAddress, amount, {from: DApp.currentAccount});
                })
                .then(function(tx){
                    console.log(tx);
                    transferEvent = tx.logs[0].args;
                    var from = transferEvent.from;
                    var amount = transferEvent.value.toNumber()

                    DApp.addFundsToReserve(reserveAddress, 'alkemitoken', amount);
                });
        } else {
            throw new Error("Unknown currency!");
        }
    },

    /**************************************************************************
     * Reserve amounts tracking methods.
     *************************************************************************/    
    addFundsToReserve: function(reserveAddress, token, amount){
        if(typeof DApp.reserves[reserveAddress] == "undefined"){
            DApp.reserves[reserveAddress] = {};
        }
        if(typeof DApp.reserves[reserveAddress][token] == "undefined"){
            DApp.reserves[reserveAddress][token] = 0;
        }
        console.log("addFundsToReserve", reserveAddress, token, amount)
        DApp.reserves[reserveAddress][token] += amount;

        //refresh doesn't work so using a workaround
        //DApp.table.bootstrapTable('refresh');
        DApp.table.bootstrapTable('updateRow', {index: 1000, row: null})
    },

    getKnownReserveBallance: function(reserveAddress, token){
        if(typeof DApp.reserves[reserveAddress] == "undefined") return 0;
        if(typeof DApp.reserves[reserveAddress][token] == "undefined") return 0;
        var value = DApp.reserves[reserveAddress][token];
        console.log(reserveAddress, token, value);
        return value
    },

    /**************************************************************************
     * Form methods.
     *************************************************************************/
    initCreateReserveForm: function(){
        $("#create-reserve-form").submit(function(event) {
            event.preventDefault();
            var form = $(this);
            var ethAddress = form.find("#ethereumAddress").val();
            var ethAmount = form.find("#etherAmount").val();
            var unlockDate = new Date(form.find("#unlockDate").val()).getTime() / 1000;
            DApp.createNewReserve(ethAddress, ethAmount, unlockDate);
        });
    },

    prefillCreateReserveForm: function(){
        $("#create-reserve-form #ethereumAddress").val(DApp.currentAccount);
        $("#create-reserve-form #etherAmount").val(0.0);
        var date = new Date();
        date.setMinutes(date.getMinutes() + 10);
        date = date.toISOString();
        date = date.slice(0, -8)
        $("#create-reserve-form #unlockDate").val(date);
    },

    initTopupReserveForm: function(){
        console.log("initTopupReserveForm");
        $("#topup-reserve-form").submit(function(event) {
            event.preventDefault();
            var form = $(this);
            var targetReserveAddress = form.find('#knownReserveAddresses option').filter(":selected").val();
            var amount = form.find("#amount").val();
            var currency = form.find("#currency").val();
            console.log("[r] " + targetReserveAddress + "; " + amount + "; " + currency)
            DApp.topupReserve(targetReserveAddress, amount, currency);
        });
    },

    updateKnownReserveAddresses: function(reserveAddress){
        // Add new address option to dropdown.
        $("#knownReserveAddresses").append("<option value='" + reserveAddress + "'>" + reserveAddress + "</option>");

        // Get rid of duplicate addresses
        var usedNames = {};
        $("select[id='knownReserveAddresses'] > option").each(function () {
            if(usedNames[this.text]) {
                $(this).remove();
            } else {
                usedNames[this.text] = this.value;
            }
        });
    },

    updateClaimReserveAddresses: function(reserveAddress, to){
        //Only pick owned accounts
        if(DApp.currentAccount === to){
            // Add new address option to dropdown.
            $("#claimReserveAddresses").append("<option value='" + reserveAddress + "'>" + reserveAddress + "</option>");

            // Get rid of duplicate addresses
            var usedNames = {};
            $("select[id='claimReserveAddresses'] > option").each(function () {
                if(usedNames[this.text]) {
                    $(this).remove();
                } else {
                    usedNames[this.text] = this.value;
                }
            });
        }
    },

    updateClaimForm: function(){
        var form = $('#claim-funds-form');
        var reserve = $('#claimReserveAddresses').val();
        var currency = form.find("#claimableCurrency").val();
        if(currency == "ether"){
            var weiValue = DApp.getKnownReserveBallance(reserve, 'wei');
            var ethValue = web3.fromWei(weiValue, 'ether');
            form.find("#claimableAmount").val(ethValue);
        } else if(currency == "alkemitoken") {
            var alkemiValue = DApp.getKnownReserveBallance(reserve, 'alkemitoken')
            form.find("#claimableAmount").val(alkemiValue);
        } else {
            console.log("Unknown currency set: " + currency);
        }

        //Update Unlock In
        DApp.table.bootstrapTable('getData').forEach(function(row) {
            if(row["reserve"] == reserve) {
                var unlockDate = row["unlockDate"];
                var now = Math.floor(Date.now() / 1000);
                if(now >= unlockDate) {
                    $("#unlockIn").val('OPEN');
                    $("#claim-submit-button").prop('disabled', false);
                } else {
                    $("#unlockIn").val(DApp.dateFormatter(unlockDate));
                    $("#claim-submit-button").prop('disabled', true);
                }
            }
        });
    },

    initClaimForm: function(){
        console.log("initClaimForm");

        $('#claim-funds-form #claimReserveAddresses').change(DApp.updateClaimForm);
        $('#claim-funds-form #claimableCurrency').change(DApp.updateClaimForm);
        $('a[data-toggle="tab"]').on('shown.bs.tab', DApp.updateClaimForm);

        $("#claim-funds-form").submit(function(event) {
            event.preventDefault();
            var form = $(this);
            var reserveAddress = form.find('#claimReserveAddresses option').filter(":selected").val();
            var currency = form.find("#claimableCurrency").val();

            DApp.claimFunds(reserveAddress, currency);
        });
    },


    /**************************************************************************
     * Table methods
     *************************************************************************/
    initTable: function(){
        DApp.table = $("#reserves-table");
        DApp.table.bootstrapTable({
            iconsPrefix: 'fa',
            icons: {
                // paginationSwitchDown: 'glyphicon-collapse-down icon-chevron-down',
                // paginationSwitchUp: 'glyphicon-collapse-up icon-chevron-up',
                // refresh: 'glyphicon-refresh icon-refresh',
                // toggle: 'glyphicon-list-alt icon-list-alt',
                // columns: 'glyphicon-th icon-th',
                detailOpen: 'fa-plus',
                detailClose: 'fa-minus'
            },
            detailView: true,
            detailFormatter: DApp.detailFormatter,
            sortName: 'createdAt',
            sortOrder: 'desc',
            columns: [
                { 
                    field: 'from', 
                    title: 'From',
                    formatter: DApp.hashFormatter,
                    searchable: true
                }, { 
                    field: 'type',        
                    title: 'Type',
                    formatter: DApp.typeFormatter       
                },{ 
                    field: 'to',
                    title: 'To',
                    formatter: DApp.hashFormatter
                },{ 
                    field: 'reserve',      
                    title: 'Reserve',
                    formatter: DApp.hashFormatter     
                },{ 
                    field: 'createdAt',
                    title: 'Age',
                    formatter: DApp.dateFormatter,
                    sortable: true
                },{ 
                    field: 'unlockDate',
                    title: 'Unlock In',
                    formatter: DApp.dateFormatter,
                    sortable: true
                },{ 
                    field: 'value',
                    title: "Value",
                    formatter: DApp.valueFormatter,
                    sortable: false
                },{ 
                    field: 'actions',
                    title: "Actions",
                    formatter: DApp.actionFormatter
                }
            ],
        });
    },

    addReserveToTable: function(from, to, reserve, createdAt, unlockDate, value, currency = "Ether"){
        newRow = {
            type: DApp.discoverType(from, to),
            from: from,
            to: to,
            reserve, reserve,
            createdAt: createdAt,
            unlockDate: unlockDate,
        }
        DApp.table.bootstrapTable('append', newRow);

        DApp.updateKnownReserveAddresses(reserve);
        DApp.updateClaimReserveAddresses(reserve, to);
    },

    discoverType: function(from, to){
        if(from == to && from == DApp.currentAccount){
            return "self";
        } else if(from == DApp.currentAccount){
            return "out";
        } else if(to == DApp.currentAccount){
            return "in";
        } else {
            throw new Error("Unknown type!");
        }
    },

    typeFormatter: function(type){
        var badgeClass = {
            "self": "badge-info",
            "in":   "badge-success",
            "out":  "badge-warning"
        };

        return `<span class="badge ${badgeClass[type]}">${type}</span>`;
    },

    hashFormatter: function(hash, row, index){
        shortHash = hash.slice(0, 10);
        return `<a href="https://rinkeby.etherscan.io/address/${hash}">${shortHash}...</a>`;
    },

    dateFormatter: function(timestamp, row, index){
        return moment(timestamp*1000).fromNow();
    },

    valueFormatter: function(cell, row){
        var weiValue = DApp.getKnownReserveBallance(row['reserve'], 'wei');
        var ethValue = web3.fromWei(weiValue, 'ether');
        var alkemiValue = DApp.getKnownReserveBallance(row['reserve'], 'alkemitoken')

        console.log("xxxx", row['reserve'], ethValue, alkemiValue);

        if(ethValue == 0 && alkemiValue == 0){
            return 'Reserve empty';
        } 
        var html = '';
        if(ethValue > 0) { html += `${ethValue} Ether</br>`}
        if(alkemiValue > 0) { html += `${alkemiValue} AlkemiToken`}

        return html;
    },

    detailFormatter: function(index, row){
        console.log("asd")
        var table = $("<table></table");
        return table.bootstrapTable({
            showHeader: false,
            columns: [
                { 
                    field: 'key', 
                    title: 'Key',
                    cellStyle: DApp.detailViewKeyColumnFormatter 
                }, { 
                    field: 'value',        
                    title: 'Value',
                }
            ],
            data: [
                {
                    key: "From",
                    value: row['from']
                }, {
                    key: "Type",
                    value: DApp.typeFormatter(row['type'])
                },{
                    key: "To",
                    value: row['to']
                },{
                    key: "Reserve Address",
                    value: row['reserve']
                },{
                    key: "Age",
                    value: DApp.dateFormatter(row['createdAt'])
                },{
                    key: "Unlock In",
                    value: DApp.dateFormatter(row['unlockDate'])
                },{
                    key: "Value",
                    value: DApp.valueFormatter(false, row)
                }
            ],
        });
    },

    detailViewKeyColumnFormatter: function(value, row, index, field){
        return {
            classes: 'font-weight-bold',
        };
    },

    actionFormatter: function(value, row, index, field){
        var unlockDate = row["unlockDate"];
        var now = Math.floor(Date.now() / 1000);
        if(now >= unlockDate && row["to"] == DApp.currentAccount) {
            var html = `<button class="btn btn-danger" onClick="DApp.handleTopupButtonClick('${row['reserve']}')">Topup</button>` +
                    `<button class="btn btn-warning text-white" onClick="DApp.handleClaimButtonClick('${row['reserve']}')">Claim</button>`;
        } else {
            var html = `<button class="btn btn-danger" onClick="DApp.handleTopupButtonClick('${row['reserve']}')">Topup</button>`;
        }
        return html;
    },

    handleTopupButtonClick: function(reserveAddress){
        $('#knownReserveAddresses').val(reserveAddress).change();
        $('#topup-tab').tab('show');
    },

    handleClaimButtonClick: function(reserveAddress){
        $('#claimReserveAddresses').val(reserveAddress).change();
        DApp.updateClaimForm();
        $('#claim-tab').tab('show');
    }
}

$(function() {
    DApp.init();
});

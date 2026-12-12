/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2024 Scratch Quantum Project
 * All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

'use strict';

goog.provide('Blockly.Blocks.quantum');

goog.require('Blockly.Blocks');
goog.require('Blockly.Colours');
goog.require('Blockly.ScratchBlocks.VerticalExtensions');


// ============================================
// 1. quantum_createCircuit - 양자 회로 만들기
// ============================================
Blockly.Blocks['quantum_createCircuit'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_createCircuit",
      "message0": Blockly.Msg.QUANTUM_CREATECIRCUIT,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM_QUBITS"
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "shape_statement"]
    });
  }
};

// ============================================
// 1-1. quantum_prepareState - 큐비트 상태 준비하기 (회로 시작 부분)
// ============================================
Blockly.Blocks['quantum_prepareState'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_prepareState",
      "message0": Blockly.Msg.QUANTUM_PREPARESTATE,
      "args0": [
        {
          "type": "input_value",
          "name": "QUBIT"
        },
        {
          "type": "field_dropdown",
          "name": "STATE",
          "options": [
            ['0', '0'],
            ['1', '1']
          ]
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "shape_statement"]
    });
  }
};

// ============================================
// 2-5. quantum_gateH / X / Y / Z - single-qubit gates
// ============================================
// Each gate block starts with one qubit slot. A "+" button adds a slot to the
// right and a "-" button removes the last one, so one block can apply the
// gate to several qubits ("H gate qubit (0) (1)"). The slot count is kept in
// the block's mutation (<mutation qubits="2">); slots are named QUBIT,
// QUBIT2, QUBIT3 ... Blocks saved before this change have no mutation and
// load with one slot.

/**
 * Most slots a gate block can have.
 * @const {number}
 */
Blockly.Blocks.quantum.MAX_QUBIT_SLOTS = 5;

/**
 * Round "+" and "-" button icons, drawn to sit on the quantum block colour.
 * @const {string}
 */
Blockly.Blocks.quantum.ICON_ADD = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
    '<circle cx="12" cy="12" r="11" fill="#ffffff" fill-opacity="0.9"/>' +
    '<path d="M12 6.5v11M6.5 12h11" stroke="#3a3a8c" stroke-width="2.6" stroke-linecap="round"/>' +
    '</svg>');
/** @const {string} */
Blockly.Blocks.quantum.ICON_REMOVE = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
    '<circle cx="12" cy="12" r="11" fill="#ffffff" fill-opacity="0.9"/>' +
    '<path d="M6.5 12h11" stroke="#3a3a8c" stroke-width="2.6" stroke-linecap="round"/>' +
    '</svg>');

/**
 * An image on a block that runs a function when clicked (the "+" and "-" buttons).
 * It has no name, so it is never saved with the block.
 * @param {string} src Image URL.
 * @param {string} alt Text for screen readers.
 * @param {function(this:Blockly.Block)} onClick Called with the block as `this`.
 * @extends {Blockly.FieldImage}
 * @constructor
 */
Blockly.Blocks.quantum.FieldButton = function(src, alt, onClick) {
  Blockly.Blocks.quantum.FieldButton.superClass_.constructor.call(
      this, src, 24, 24, alt, false);
  this.onClick_ = onClick;
};
goog.inherits(Blockly.Blocks.quantum.FieldButton, Blockly.FieldImage);

/**
 * Editable, so a click on it counts as a field click instead of a block click.
 */
Blockly.Blocks.quantum.FieldButton.prototype.EDITABLE = true;

/**
 * Not saved with the block.
 */
Blockly.Blocks.quantum.FieldButton.prototype.SERIALIZABLE = false;

Blockly.Blocks.quantum.FieldButton.prototype.init = function() {
  if (this.fieldGroup_) {
    return;
  }
  Blockly.Blocks.quantum.FieldButton.superClass_.init.call(this);
  this.fieldGroup_.style.cursor = 'pointer';
  this.mouseDownWrapper_ = Blockly.bindEventWithChecks_(
      this.fieldGroup_, 'mousedown', this, this.onMouseDown_);
};

Blockly.Blocks.quantum.FieldButton.prototype.dispose = function() {
  if (this.mouseDownWrapper_) {
    Blockly.unbindEvent_(this.mouseDownWrapper_);
    this.mouseDownWrapper_ = null;
  }
  Blockly.Blocks.quantum.FieldButton.superClass_.dispose.call(this);
};

Blockly.Blocks.quantum.FieldButton.prototype.showEditor_ = function() {
  var block = this.sourceBlock_;
  // Palette blocks stay as they are; the buttons work once a block is in the script area.
  if (!block || block.isInFlyout || !block.isEditable()) {
    return;
  }
  this.onClick_.call(block);
};

/**
 * Methods shared by the single-qubit gate blocks.
 * @type {!Object}
 */
Blockly.Blocks.quantum.QUBIT_SLOTS_MIXIN = {
  /**
   * @param {number} n Slot number, from 1.
   * @return {string} The input name of that slot.
   */
  qubitInputName_: function(n) {
    return n == 1 ? 'QUBIT' : 'QUBIT' + n;
  },

  /**
   * @return {!Element} XML storing the number of qubit slots.
   * @this Blockly.Block
   */
  mutationToDom: function() {
    var container = document.createElement('mutation');
    container.setAttribute('qubits', String(this.qubitSlots_));
    return container;
  },

  /**
   * Restore the number of qubit slots. Only the inputs are created here; their
   * number blocks come from the saved XML.
   * @param {!Element} xmlElement XML from mutationToDom.
   * @this Blockly.Block
   */
  domToMutation: function(xmlElement) {
    var count = parseInt(xmlElement.getAttribute('qubits'), 10);
    this.setQubitSlots_(isNaN(count) ? 1 : count, false);
  },

  /**
   * Add or remove slots so there are `count` of them, then rebuild the buttons.
   * @param {number} count Wanted number of slots.
   * @param {boolean} withShadows Whether new slots get a number block. True
   *     for a click; false while loading, where the XML brings its own blocks.
   * @this Blockly.Block
   */
  setQubitSlots_: function(count, withShadows) {
    count = Math.max(1, Math.min(Blockly.Blocks.quantum.MAX_QUBIT_SLOTS, count));
    if (this.getInput('BUTTONS')) {
      this.removeInput('BUTTONS');
    }
    while (this.qubitSlots_ < count) {
      this.qubitSlots_++;
      var input = this.appendValueInput(this.qubitInputName_(this.qubitSlots_));
      if (withShadows) {
        this.attachQubitShadow_(input, this.nextQubitNumber_());
      }
    }
    while (this.qubitSlots_ > count) {
      this.removeQubitSlot_(this.qubitInputName_(this.qubitSlots_));
      this.qubitSlots_--;
    }
    var buttons = this.appendDummyInput('BUTTONS');
    if (this.qubitSlots_ > 1) {
      buttons.appendField(new Blockly.Blocks.quantum.FieldButton(
          Blockly.Blocks.quantum.ICON_REMOVE, '-', function() {
            this.changeQubitSlots_(-1);
          }));
    }
    if (this.qubitSlots_ < Blockly.Blocks.quantum.MAX_QUBIT_SLOTS) {
      buttons.appendField(new Blockly.Blocks.quantum.FieldButton(
          Blockly.Blocks.quantum.ICON_ADD, '+', function() {
            this.changeQubitSlots_(1);
          }));
    }
  },

  /**
   * A "+" or "-" click: change the slot count and tell the VM (and undo) about it.
   * @param {number} delta +1 or -1.
   * @this Blockly.Block
   */
  changeQubitSlots_: function(delta) {
    var oldMutation = Blockly.Xml.domToText(this.mutationToDom());
    Blockly.Events.setGroup(true);
    try {
      this.setQubitSlots_(this.qubitSlots_ + delta, true);
      var newMutation = Blockly.Xml.domToText(this.mutationToDom());
      if (oldMutation != newMutation) {
        Blockly.Events.fire(new Blockly.Events.BlockChange(
            this, 'mutation', null, oldMutation, newMutation));
      }
    } finally {
      Blockly.Events.setGroup(false);
    }
    if (this.rendered) {
      this.render();
    }
  },

  /**
   * @return {number} The qubit after the one in the last slot, as the new slot's default.
   * @this Blockly.Block
   */
  nextQubitNumber_: function() {
    var previous = this.getInput(this.qubitInputName_(this.qubitSlots_ - 1));
    var target = previous && previous.connection.targetBlock();
    var value = target && target.type == 'math_number' ?
        parseInt(target.getFieldValue('NUM'), 10) : NaN;
    return isNaN(value) ? this.qubitSlots_ - 1 : value + 1;
  },

  /**
   * Put a number block holding `qubit` into a new slot, like the palette's.
   * @param {!Blockly.Input} input The new slot.
   * @param {number} qubit Qubit number to show.
   * @this Blockly.Block
   */
  attachQubitShadow_: function(input, qubit) {
    var shadow;
    Blockly.Events.disable();
    try {
      shadow = this.workspace.newBlock('math_number');
      shadow.setFieldValue(String(qubit), 'NUM');
      shadow.setShadow(true);
      if (this.rendered) {
        shadow.initSvg();
        shadow.render(false);
      }
    } finally {
      Blockly.Events.enable();
    }
    if (Blockly.Events.isEnabled()) {
      Blockly.Events.fire(new Blockly.Events.BlockCreate(shadow));
    }
    // Connecting fires a move event, which tells the VM about the new input.
    shadow.outputConnection.connect(input.connection);
  },

  /**
   * Remove the last slot. A reporter placed in it is dropped next to the block.
   * The slot's number block is removed without events: the VM ignores deleting
   * number blocks and would otherwise keep it as a loose script. The VM reads
   * only as many slots as the mutation says, so the leftover input is harmless.
   * @param {string} name Input name of the slot.
   * @this Blockly.Block
   */
  removeQubitSlot_: function(name) {
    var input = this.getInput(name);
    if (!input) {
      return;
    }
    var target = input.connection && input.connection.targetBlock();
    if (target && !target.isShadow()) {
      // Moving a real block out is an ordinary move the VM understands.
      target.unplug();
      target.bumpNeighbours_ && target.bumpNeighbours_();
    }
    Blockly.Events.disable();
    try {
      this.removeInput(name);
    } finally {
      Blockly.Events.enable();
    }
  }
};

/**
 * Define a single-qubit gate block.
 * @param {string} type Block type, e.g. 'quantum_gateH'.
 * @param {string} messageKey Blockly.Msg key of the block text, with %1 for the
 *     first qubit slot. Read when a block is made, so it follows the editor language.
 */
Blockly.Blocks.quantum.defineGateBlock = function(type, messageKey) {
  var definition = {
    init: function() {
      this.jsonInit({
        "id": type,
        "message0": Blockly.Msg[messageKey],
        "args0": [
          {
            "type": "input_value",
            "name": "QUBIT"
          }
        ],
        "category": Blockly.Categories.quantum,
        "extensions": ["colours_quantum", "shape_statement"]
      });
      this.qubitSlots_ = 1;
      this.setQubitSlots_(1, false);
    }
  };
  Object.keys(Blockly.Blocks.quantum.QUBIT_SLOTS_MIXIN).forEach(function(key) {
    definition[key] = Blockly.Blocks.quantum.QUBIT_SLOTS_MIXIN[key];
  });
  Blockly.Blocks[type] = definition;
};

Blockly.Blocks.quantum.defineGateBlock('quantum_gateH', 'QUANTUM_GATE_H');
Blockly.Blocks.quantum.defineGateBlock('quantum_gateX', 'QUANTUM_GATE_X');
Blockly.Blocks.quantum.defineGateBlock('quantum_gateY', 'QUANTUM_GATE_Y');
Blockly.Blocks.quantum.defineGateBlock('quantum_gateZ', 'QUANTUM_GATE_Z');

// ============================================
// 6. quantum_gateCX - CNOT 게이트 (Controlled-NOT)
// ============================================
Blockly.Blocks['quantum_gateCX'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_gateCX",
      "message0": Blockly.Msg.QUANTUM_GATE_CX,
      "args0": [
        {
          "type": "input_value",
          "name": "CONTROL"
        },
        {
          "type": "input_value",
          "name": "TARGET"
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "shape_statement"]
    });
  }
};

// ============================================
// 7. quantum_measureAll - 모든 큐비트 측정하기
// ============================================
Blockly.Blocks['quantum_measureAll'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_measureAll",
      "message0": Blockly.Msg.QUANTUM_MEASUREALL,
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "shape_statement"]
    });
  }
};

// ============================================
// 8. quantum_run - 양자 회로 실행하기
// ============================================
Blockly.Blocks['quantum_run'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_run",
      "message0": Blockly.Msg.QUANTUM_RUN,
      "message1": "%1", // Statement: wrapped circuit blocks (create / gates / measure)
      "args0": [
        {
          "type": "input_value",
          "name": "SHOTS"
        }
      ],
      "args1": [
        {
          "type": "input_statement",
          "name": "SUBSTACK"
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["shape_statement"]
    });
    // Lighter pink so the run/wrapper block stands out from the other
    // quantum blocks (which use the standard quantum category pink).
    this.setColourFromRawValues_("#FF80AB", "#F86F9E", "#EC5E8F", "#EC5E8F");
  }
};

// ============================================
// 9. quantum_getResult - 측정 결과 (간단한 텍스트)
// ============================================
Blockly.Blocks['quantum_getResult'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_getResult",
      "message0": Blockly.Msg.QUANTUM_GETRESULT,
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "output_string"]
    });
  }
};

// ============================================
// 11. quantum_getShotResult - n번째 shot 결과
// ============================================
Blockly.Blocks['quantum_getShotResult'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_getShotResult",
      "message0": Blockly.Msg.QUANTUM_GETSHOTRESULT,
      "args0": [
        {
          "type": "input_value",
          "name": "INDEX"
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "output_string"]
    });
  }
};

// ============================================
// 12. quantum_getQubitOfShot - shot N에서 qubit Q 결과
// ============================================
Blockly.Blocks['quantum_getQubitOfShot'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_getQubitOfShot",
      "message0": Blockly.Msg.QUANTUM_GETQUBITOFSHOT,
      "args0": [
        {
          "type": "input_value",
          "name": "QUBIT"
        },
        {
          "type": "input_value",
          "name": "SHOT"
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "output_string"]
    });
  }
};

// ============================================
// 10. quantum_getResultData - 측정 결과 데이터 (드롭다운)
// ============================================
Blockly.Blocks['quantum_getResultData'] = {
  init: function() {
    this.jsonInit({
      "id": "quantum_getResultData",
      "message0": Blockly.Msg.QUANTUM_GETRESULTDATA,
      "args0": [
        {
          "type": "field_dropdown",
          "name": "DATA_TYPE",
          "options": [
            [Blockly.Msg.QUANTUM_RESULT_STATE, 'state'],
            [Blockly.Msg.QUANTUM_RESULT_COUNTS, 'counts']
          ]
        }
      ],
      "category": Blockly.Categories.quantum,
      "extensions": ["colours_quantum", "output_string"]
    });
  }
};

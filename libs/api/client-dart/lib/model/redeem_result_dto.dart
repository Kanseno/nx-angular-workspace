//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class RedeemResultDto {
  /// Returns a new [RedeemResultDto] instance.
  RedeemResultDto({
    required this.added,
    required this.card,
  });

  /// Stamps actually added (0 when the card was already full)
  num added;

  CardDto card;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is RedeemResultDto && other.added == added && other.card == card;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (added.hashCode) + (card.hashCode);

  @override
  String toString() => 'RedeemResultDto[added=$added, card=$card]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'added'] = this.added;
    json[r'card'] = this.card;
    return json;
  }

  /// Returns a new [RedeemResultDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static RedeemResultDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'added'),
            'Required key "RedeemResultDto[added]" is missing from JSON.');
        assert(json[r'added'] != null,
            'Required key "RedeemResultDto[added]" has a null value in JSON.');
        assert(json.containsKey(r'card'),
            'Required key "RedeemResultDto[card]" is missing from JSON.');
        assert(json[r'card'] != null,
            'Required key "RedeemResultDto[card]" has a null value in JSON.');
        return true;
      }());

      return RedeemResultDto(
        added: num.parse('${json[r'added']}'),
        card: CardDto.fromJson(json[r'card'])!,
      );
    }
    return null;
  }

  static List<RedeemResultDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <RedeemResultDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = RedeemResultDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, RedeemResultDto> mapFromJson(dynamic json) {
    final map = <String, RedeemResultDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = RedeemResultDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of RedeemResultDto-objects as value to a dart map
  static Map<String, List<RedeemResultDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<RedeemResultDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = RedeemResultDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'added',
    'card',
  };
}
